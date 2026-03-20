
package com.tmri.tfc.webservice;

import javax.xml.bind.JAXBElement;
import javax.xml.bind.annotation.XmlAccessType;
import javax.xml.bind.annotation.XmlAccessorType;
import javax.xml.bind.annotation.XmlElementRef;
import javax.xml.bind.annotation.XmlType;


/**
 * <p>uploadImageDataset complex type的 Java 类。
 * 
 * <p>以下模式片段指定包含在此类中的预期内容。
 * 
 * <pre>
 * &lt;complexType name="uploadImageDataset">
 *   &lt;complexContent>
 *     &lt;restriction base="{http://www.w3.org/2001/XMLSchema}anyType">
 *       &lt;sequence>
 *         &lt;element name="files" type="{http://webservice.tfc.tmri.com}FileItemArray" minOccurs="0"/>
 *       &lt;/sequence>
 *     &lt;/restriction>
 *   &lt;/complexContent>
 * &lt;/complexType>
 * </pre>
 * 
 * 
 */
@XmlAccessorType(XmlAccessType.FIELD)
@XmlType(name = "uploadImageDataset", propOrder = {
    "files"
})
public class UploadImageDataset {

    @XmlElementRef(name = "files", namespace = "http://webservice.tfc.tmri.com", type = JAXBElement.class, required = false)
    protected JAXBElement<FileItemArray> files;

    /**
     * 获取files属性的值。
     * 
     * @return
     *     possible object is
     *     {@link JAXBElement }{@code <}{@link FileItemArray }{@code >}
     *     
     */
    public JAXBElement<FileItemArray> getFiles() {
        return files;
    }

    /**
     * 设置files属性的值。
     * 
     * @param value
     *     allowed object is
     *     {@link JAXBElement }{@code <}{@link FileItemArray }{@code >}
     *     
     */
    public void setFiles(JAXBElement<FileItemArray> value) {
        this.files = value;
    }

}
